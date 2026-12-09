
function _processform_8BACKi(){
	if (BX('bxajaxid_76cfb51b609390091729beff83809224_8BACKi'))
	{
		var obForm = BX('bxajaxid_76cfb51b609390091729beff83809224_8BACKi').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_76cfb51b609390091729beff83809224', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_8BACKi);
}
if (BX('bxajaxid_76cfb51b609390091729beff83809224_8BACKi'))
	_processform_8BACKi();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_8BACKi);
