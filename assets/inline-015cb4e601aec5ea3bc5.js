
function _processform_8BACKi(){
	if (BX('bxajaxid_3c4a88ea682e36cefb90157e32eafd14_8BACKi'))
	{
		var obForm = BX('bxajaxid_3c4a88ea682e36cefb90157e32eafd14_8BACKi').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_3c4a88ea682e36cefb90157e32eafd14', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_8BACKi);
}
if (BX('bxajaxid_3c4a88ea682e36cefb90157e32eafd14_8BACKi'))
	_processform_8BACKi();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_8BACKi);
