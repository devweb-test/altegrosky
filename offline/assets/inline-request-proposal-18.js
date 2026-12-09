
function _processform_8BACKi(){
	if (BX('bxajaxid_68bb0ff4cbb7a85b4c157a12dda46485_8BACKi'))
	{
		var obForm = BX('bxajaxid_68bb0ff4cbb7a85b4c157a12dda46485_8BACKi').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_68bb0ff4cbb7a85b4c157a12dda46485', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_8BACKi);
}
if (BX('bxajaxid_68bb0ff4cbb7a85b4c157a12dda46485_8BACKi'))
	_processform_8BACKi();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_8BACKi);
